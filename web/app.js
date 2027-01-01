// The page: which mod is open, what of it is being changed, and what is wrong with it.
import { ask, askName, button, confirmed, field, fill, h, input, tell } from "./ui.js";
import { server, store, takeKey } from "./store.js";
import { forgetFiles } from "./game/load.js";
import { forgetThumbs } from "./thumb.js";
import { language, setLanguage, t, wrongIn } from "./words/words.js";
import { fighter, filesOf, roomOf, usersOf } from "./names.js";
import { choosePicture } from "./picture.js";
import { fightEditor } from "./edit/fight.js";
import { textEditor } from "./edit/plain.js";
import { sceneEditor } from "./edit/scene.js";
import { effectEditor } from "./edit/effect.js";
import { wallsEditor, newWalls } from "./edit/walls.js";
import { scriptEditor, scriptWrongs } from "./edit/script.js";
import { newBoss, ownBoss } from "./edit/boss.js";
import { newMap, ownMap } from "./edit/map.js";
import { finishPage } from "./finish.js";

const EDITORS = { ".txt": fightEditor, ".scene": sceneEditor, ".effect": effectEditor, ".walls": wallsEditor, ".lua": scriptEditor };
const PAGES = { "new walls": newWalls, "new boss": newBoss, "new map": newMap, finish: finishPage, about: aboutMod };
const ending = name => name.slice(name.lastIndexOf(".")).toLowerCase();
const stem = name => name.slice(0, name.lastIndexOf("."));

const body = document.getElementById("page");
let now = null, given = null, asText = false, open = null;       // What is shown, and its editor: {element, again, end}

// ---- going to something

export function go(name, more = null) {
  if (name === "new effect") return void makeEffect();
  [now, given] = [name, more];
  show();
}

function end() {
  open?.end?.();
  open = null;
}

function show() {
  end();
  if (!store.mod) return home();
  if (!now || (now.includes(".") && !(now in store.mod.texts) && !PAGES[now] && !now.startsWith("boss ") && !now.startsWith("map "))) now = filesOf(".txt")[0] ?? "about";
  const main = document.getElementById("main") ?? layout();
  const isFile = now in store.mod.texts;
  try {
    open = isFile ? (asText ? textEditor : EDITORS[ending(now)])(now, given)
      : now.startsWith("boss ") ? ownBoss(now.slice(5)) : now.startsWith("map ") ? ownMap(now.slice(4)) : PAGES[now](given);
  } catch (wrong) {                    // The text has something that the forms cannot show: as it is.
    console.error(wrong);
    open = isFile ? textEditor(now) : { element: h("p.bad", wrong.message) };
  }
  given = null;
  fill(main, isFile ? fileHead() : null, open.element);
  sidebar();
  problems();
}

function fileHead() {
  const wrong = store.wrongOf(now).length, users = ending(now) === ".txt" ? [] : usersOf(now), canRename = ending(now) !== ".effect";
  return h("div.filehead", h("h1", stem(now), h("span.quiet", ending(now))),
    ending(now) !== ".txt" ? h("span.quiet", users.length ? `${t("usedBy")} ${users.map(stem).join(", ")}` : t("usedByNone")) : null, h("span.space"),
    h("div.tabs", h(`button${asText ? "" : ".on"}`, { type: "button", onclick: () => { asText = false; show(); } }, t("visual")),
      h(`button${asText ? ".on" : ""}`, { type: "button", onclick: () => { asText = true; show(); } }, t("text"), wrong ? h("span.dot") : null)),
    canRename ? button(t("rename"), rename) : null, button(t("remove"), remove, { kind: "soft" }));
}

async function rename() {
  const name = await askName(t("rename"), { value: stem(now), pattern: "[A-Za-z0-9_\\-]{1,40}", hint: t("fileNameHint"), done: t("rename") });
  if (name && name !== stem(now)) await doing(async () => {
    await store.save();
    store.take(await server("rename", { old: now, new: name + ending(now) }));
    [store.past, store.future] = [[], []];
    go(name + ending(now));
  });
}
async function remove() {
  const users = ending(now) === ".txt" ? [] : usersOf(now);
  if (await confirmed(t("removeTitle", { name: now }), users.length ? `${t("removeUsed", { names: users.map(stem).join(", ") })} ${t("removeHelp")}` : t("removeHelp"), t("remove"))) await doing(async () => {
    await store.save();
    store.take(await server("remove", { name: now }));
    [store.past, store.future] = [[], []];
    await store.check();
    go(null);
  });
}

export async function doing(action) {
  try { return await action(); } catch (wrong) { tell(wrongIn(wrong.message), "bad"); return null; }
}

// ---- new things

async function newFight() {
  const name = await askName(t("newFight"), { text: t("newFightHelp"), placeholder: t("newFightExample") });
  if (!name) return;
  let file = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 30) || "fight";
  if (`${file}.txt` in store.mod.texts) for (let i = 2; ; i++) if (!(`${file}_${i}.txt` in store.mod.texts)) { file += `_${i}`; break; }
  store.edit(`${file}.txt`, `name: ${name.replace(/#/g, "")}\nmap: Arena\nstars: 2\nlevel: 14\nround: Flood x4\n`);
  go(`${file}.txt`);
}
async function makeEffect() {
  const name = await askName(t("newEffect"), { text: t("newEffectHelp"), placeholder: "dark_flame", pattern: "[a-z][a-z0-9_]{0,23}", hint: t("effectNameHint") });
  if (name) await doing(async () => { const { file, contents } = await server("new", { kind: "effect", name }); store.take(contents); await store.check(); go(file); });
}
async function newScript() {
  const all = [...Object.keys(store.tables.storyBosses), ...Object.keys(store.mod.bosses)];
  const who = await ask(t("newScript"), close => h("div.column", h("p", t("newScriptHelp")), h("div.row.wrap", all.map(one => button(one, () => close(one))))));
  if (who) await doing(async () => { const { file, contents } = await server("new", { kind: "script", name: who }); store.take(contents); go(file); });
}
async function newScene() {
  const { enemies, arenaBosses, storyBosses } = store.tables, all = [...Object.keys(store.mod.bosses), ...Object.keys(storyBosses), ...Object.keys(arenaBosses), ...Object.keys(enemies)].filter(one => !roomOf(fighter(one)));
  const who = await ask(t("newScene"), close => h("div.column", h("p", t("newSceneHelp")), h("div.row.wrap", all.map(one => button(one, () => close(one))))));
  if (who) await doing(async () => { const { file, contents } = await server("new", { kind: "scene", name: who }); store.take(contents); go(file); });
}

// ---- the mod's own page, and choosing one

function aboutMod() {
  const head = { ...store.mod.head };
  let timer;
  const row = (key, label, help) => field(label, input(head[key], value => {
    head[key] = value;
    store.mod.head[key] = value;
    clearTimeout(timer);
    timer = setTimeout(() => doing(() => server("head", { title: head.title, author: head.originalAuthor, description: head.description })), 500);
    document.querySelector(".modname").textContent = head.title;
  }), help);
  return { element: h("div.editor", h("section.section", h("h2", t("aboutMod")), h("p.quiet", t("aboutModHelp")), row("title", t("title")), row("originalAuthor", t("author")), row("description", t("description")),
    h("p.quiet", store.mod.folder), h("div.row", button(t("openFolder"), () => doing(() => server("show_package"))), button(t("another"), () => { store.mod = null; show(); })))) };
}

async function folder(value = "") {
  return (await server("ask_folder", { title: t("chooseFolder") }).catch(() => null)) ?? askName(t("chooseFolder"), { value, placeholder: "C:\\Mods\\MyFights", done: t("open") });
}
async function openMod(path) {
  await doing(async () => { store.openMod(await server("open", { folder: path })); [now, asText] = [null, false]; body.replaceChildren(); show(); });
}
function newMod() {
  const made = { folder: "", title: "", author: "", description: "" };
  return ask(t("newMod"), close => {
    const where = input("", value => { made.folder = value; }, { placeholder: "C:\\Mods\\MyFights", required: true });
    return h("form.column", { onsubmit: async event => {
      event.preventDefault();
      const contents = await doing(() => server("new_mod", { ...made, description: made.description || t("usualDescription") }));
      if (contents) { close(true); store.openMod(contents); [now, asText] = [null, false]; body.replaceChildren(); show(); newFight(); }
    } },
    field(t("folder"), h("div.with", where, button(t("choose"), async () => { const path = await folder(); if (path) { made.folder = path; where.value = path; } })), t("folderHelp")),
    field(t("title"), input("", value => { made.title = value; }, { required: true, placeholder: t("titleExample") })), field(t("author"), input("", value => { made.author = value; }, { required: true })),
    field(t("description"), input("", value => { made.description = value; }, { placeholder: t("usualDescription") })), h("div.row.end", h("button.button.main", { type: "submit" }, t("create"))));
  });
}

function settings() {
  const start = store.start, made = { data: start.data, packages: start.game };
  return ask(t("settings"), close => {
    const box = (key, help) => { const control = input(made[key], value => { made[key] = value; }); return field(t(key), h("div.with", control, button(t("choose"), async () => { const path = await folder(made[key]); if (path) { made[key] = path; control.value = path; } })), help); };
    return h("form.column", { onsubmit: async event => {
      event.preventDefault();
      const answer = await doing(() => server("set_game", made));
      if (!answer) return;
      store.start = answer;
      forgetFiles(); forgetThumbs();
      close(true);
      show();
    } }, h("p", t("settingsHelp")), box("data", t("dataHelp")), box("packages", t("packagesHelp")), h("div.row.end", h("button.button.main", { type: "submit" }, t("save"))));
  });
}

function languages() {
  return h("select.language", { "aria-label": t("language"), onchange: event => { setLanguage(event.target.value); server("language", { code: event.target.value }); body.replaceChildren(); show(); } },
    [["es", "Español"], ["en", "English"]].map(([code, name]) => h("option", { value: code, selected: code === language() }, name)));
}

function home() {
  const recent = store.start.recent;
  fill(body, h("div.home", h("header", h("div", h("h1", "Mirage Arena Fight Editor"), h("p", t("homeHelp"))), languages()),
    h("div.two", h("div.column", button(t("newMod"), newMod, { kind: "main big" }), button(t("openMod"), async () => { const path = await folder(); if (path) openMod(path); }, { kind: "big" }),
      h("p.quiet", t("openModHelp"))),
    h("div.column", h("h2", t("recent")), recent.length ? recent.map(path => h("button.recent", { type: "button", onclick: () => openMod(path) }, h("b", path.split(/[\\/]/).pop()), h("span.quiet", path))) : h("p.quiet", t("noRecent")))),
    h(`div.gamefiles${store.start.hasGame ? "" : ".missing"}`, h("div", h("b", t(store.start.hasGame ? "gameFound" : "gameMissing")), h("p.quiet", t("gameFilesHelp"))), button(t("settings"), settings))));
}

// ---- round it

function layout() {
  const main = h("main", { id: "main" });
  fill(body, h("div.layout", h("header.bar", h("button.brand", { type: "button", onclick: () => { store.mod = null; body.replaceChildren(); show(); }, title: t("another") }, "Mirage Arena", h("span", t("fightEditor"))),
    h("button.modname", { type: "button", onclick: () => go("about") }, store.mod.head.title || store.mod.folder), h("span.saved"), h("span.space"),
    button("↶", () => back("undo"), { title: `${t("undo")} (Ctrl+Z)`, kind: "undo" }), button("↷", () => back("redo"), { title: `${t("redo")} (Ctrl+Y)`, kind: "redo" }), languages(),
    button("⚙", settings, { title: t("settings") }), button(t("finish"), () => go("finish"), { kind: "main" })),
  h("nav.side"), main, h("aside.problems")));
  return main;
}

function back(way) {
  const name = store[way]();
  if (name && name in store.mod.texts) go(name);
}

function sidebar() {
  const side = document.querySelector(".side"), { texts, pictures, bosses, maps } = store.mod;
  const row = (name, label) => h(`button.item${name === now ? ".on" : ""}`, { type: "button", onclick: () => go(name) }, label, store.wrongOf(name).length ? h("span.dot", { title: t("hasProblems") }) : null);
  const group = (label, names, add, show_ = stem) => h("div.itemgroup", h("div.itemhead", label, add ? button("+", add, { kind: "add", title: `${t("add")}: ${label}` }) : null), names.map(name => row(name, show_(name))));
  fill(side, group(t("fights"), filesOf(".txt"), newFight), group(t("scripts"), filesOf(".lua"), newScript), group(t("scenes"), filesOf(".scene"), newScene),
    group(t("effects"), filesOf(".effect"), makeEffect), group(t("walls"), filesOf(".walls"), () => go("new walls")),
    group(t("ownBosses"), Object.keys(bosses).map(name => `boss ${name}`), () => go("new boss"), name => name.slice(5)), group(t("ownMaps"), Object.keys(maps).map(name => `map ${name}`), () => go("new map"), name => name.slice(4)),
    h("div.itemgroup", h("div.itemhead", t("pictures"), button("+", choosePicture, { kind: "add", title: t("upload") })), Object.keys(pictures).map(name => h("div.item.still", name))));
}

export function problemRow(one) {          // One thing that is wrong, which takes you to its line.
  return h(`button.problem${one.still ? ".still" : ""}`, { type: "button", onclick: () => { asText ||= one.line > 0 && ending(one.file) !== ".lua"; go(one.file, { line: one.line }); } },
    h("span.where", one.file, one.line ? `:${one.line}` : ""), wrongIn(one));
}

function problems() {
  const place = document.querySelector(".problems"), all = store.allWrong(), wrong = all.filter(one => !one.still), advice = all.filter(one => one.still);
  if (!place) return;
  place.classList.toggle("some", all.length > 0);
  fill(place, wrong.length ? h("b", t(wrong.length === 1 ? "oneProblem" : "someProblems", { number: wrong.length })) : h("span.good", t("noProblems")), [...wrong, ...advice].slice(0, 40).map(problemRow));
  const saved = document.querySelector(".saved");
  saved.textContent = store.failed ? wrongIn(store.failed) : store.saved() ? t("saved") : t("saving");
  saved.classList.toggle("bad", Boolean(store.failed));
  document.querySelector(".undo").disabled = !store.past.length;
  document.querySelector(".redo").disabled = !store.future.length;
}

store.alsoWrong = name => ending(name) === ".lua" ? scriptWrongs(name) : [];
store.listen((what, name) => {
  if (!store.mod || !document.getElementById("main")) return;
  if (what === "wrong" || what === "saving" || what === "edit") problems();
  if (what === "wrong" || what === "files") sidebar();
  open?.heard?.(what, name);
});

addEventListener("keydown", event => {
  if (!(event.ctrlKey || event.metaKey) || !store.mod) return;
  const key = event.key.toLowerCase();
  if (key === "s") { event.preventDefault(); store.save(); }
  if (key === "z" || key === "y") { event.preventDefault(); back(key === "y" || event.shiftKey ? "redo" : "undo"); }
});

async function begin() {
  if (!takeKey()) { fill(body, h("p.bad", "Open it with Start.cmd · Ábrelo con Start.cmd")); return; }
  try {
    store.start = await server("start");
    store.tables = store.start.tables;
    setLanguage(store.start.language ?? (navigator.language.startsWith("es") ? "es" : "en"));
    show();
  } catch (wrong) { fill(body, h("p.bad", wrong.message)); }
}
begin();
