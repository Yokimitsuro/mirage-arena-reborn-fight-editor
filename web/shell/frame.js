// What is round a mod's pages: the bar, the list of what it has and what is wrong with it.
import { endingOf, filesOf, stemOf, usersOf } from "../core/files.js";
import { server } from "../core/server.js";
import { songTitle } from "../core/songs.js";
import { store } from "../core/store.js";
import { askName, confirmed, doing } from "../ui/dialogs.js";
import { button, fill, h, tabs } from "../ui/elements.js";
import { choosePicture, chooseSong } from "../ui/take.js";
import { t, wrongIn } from "../words/words.js";
import { newEffect, newFight, newScene, newScript } from "./create.js";
import { closeMod, languages, settings } from "./home.js";
import { go, goAsText, now } from "./navigation.js";
import { problemRow } from "./problems.js";

const MOST_ROWS = 40;
const FILE_NAME = "[A-Za-z0-9_\\-]{1,40}";

const part = name => document.querySelector(name);

// It gives where the pages go.
export function layout(page) {
  const main = h("main", { id: "main" });
  fill(page, h("div.layout", bar(), h("nav.side"), main, h("aside.problems")));
  return main;
}

function bar() {
  return h("header.bar",
    h("button.brand", { type: "button", onclick: closeMod, title: t("another") }, "Mirage Arena", h("span", t("fightEditor"))),
    h("button.modname", { type: "button", onclick: () => go("about") }, store.mod.head.title || store.mod.folder),
    h("span.saved"), h("span.space"),
    button("↶", () => step("undo"), { title: `${t("undo")} (Ctrl+Z)`, kind: "undo" }),
    button("↷", () => step("redo"), { title: `${t("redo")} (Ctrl+Y)`, kind: "redo" }),
    languages(),
    button("⚙", settings, { title: t("settings") }),
    button(t("finish"), () => go("finish"), { kind: "main" }));
}
export function step(way) {                // undo or redo: it goes to what has changed.
  const name = store[way]();
  if (name && name in store.mod.texts) go(name);
}

// ---- the list of what the mod has

export function drawList() {
  const { pictures, songs, bosses, enemies, maps } = store.mod, named = (kind, list) => Object.keys(list).map(name => `${kind} ${name}`);
  fill(part(".side"),
    group(t("fights"), filesOf(".txt"), newFight),
    group(t("scripts"), filesOf(".lua"), newScript),
    group(t("scenes"), filesOf(".scene"), newScene),
    group(t("effects"), filesOf(".effect"), newEffect),
    group(t("walls"), filesOf(".walls"), () => go("new walls")),
    group(t("ownBosses"), named("boss", bosses), () => go("new boss"), name => name.slice("boss ".length)),
    group(t("ownEnemies"), named("enemy", enemies), () => go("new enemy"), name => name.slice("enemy ".length)),
    group(t("ownMaps"), named("map", maps), () => go("new map"), name => name.slice("map ".length)),
    brought(t("pictures"), Object.keys(pictures), choosePicture),
    brought(t("songs"), Object.keys(songs).map(songTitle), chooseSong));
}
function brought(label, names, add) {      // They have no page.
  return h("div.itemgroup",
    h("div.itemhead", label, button("+", add, { kind: "add", title: t("upload") })), names.map(name => h("div.item.still", name)));
}
function group(label, names, add, shown = stemOf) {
  const row = name => h(`button.item${name === now.name ? ".on" : ""}`, { type: "button", onclick: () => go(name) },
    shown(name), store.wrongOf(name).some(one => !one.still) ? h("span.dot", { title: t("hasProblems") }) : null);
  return h("div.itemgroup",
    h("div.itemhead", label, button("+", add, { kind: "add", title: `${t("add")}: ${label}` })),
    names.map(row));
}

// ---- what is wrong, and whether all is saved

export function drawState() {
  const all = store.allWrong(), wrong = all.filter(one => !one.still), advice = all.filter(one => one.still);
  const place = part(".problems"), saved = part(".saved");
  place.classList.toggle("some", all.length > 0);
  fill(place,
    wrong.length
      ? h("b", t(wrong.length === 1 ? "oneProblem" : "someProblems", { number: wrong.length }))
      : h("span.good", t("noProblems")),
    [...wrong, ...advice].slice(0, MOST_ROWS).map(problemRow));
  saved.textContent = store.failed ? wrongIn(store.failed) : t(store.saved() ? "saved" : "saving");
  saved.classList.toggle("bad", Boolean(store.failed));
  part(".undo").disabled = !store.past.length;
  part(".redo").disabled = !store.future.length;
}

// ---- over the page of a file

export function fileHead(name) {
  const ending = endingOf(name), isFight = ending === ".txt", users = isFight ? [] : usersOf(name);
  const words = [t("text"), store.wrongOf(name).some(one => !one.still) ? h("span.dot") : null];
  return h("div.filehead",
    h("h1", stemOf(name), h("span.quiet", ending)),
    isFight ? null : h("span.quiet", users.length ? `${t("usedBy")} ${users.map(stemOf).join(", ")}` : t("usedByNone")),
    h("span.space"),
    h("div.tabs", tabs([["visual", t("visual")], ["text", ...words]], now.asText ? "text" : "visual", one => goAsText(one === "text"))),
    ending === ".effect" ? null : button(t("rename"), () => rename(name)),
    button(t("remove"), () => remove(name, users), { kind: "soft" }));
}

async function rename(name) {
  const ending = endingOf(name);
  const given = await askName(t("rename"), { value: stemOf(name), pattern: FILE_NAME, hint: t("fileNameHint"), done: t("rename") });
  if (!given || given === stemOf(name)) return;
  await doing(async () => {
    await store.save();
    store.take(await server("rename", { old: name, new: given + ending }));
    store.forgetChanges();
    go(given + ending);
  });
}

async function remove(name, users) {
  const used = users.length ? `${t("removeUsed", { names: users.map(stemOf).join(", ") })} ` : "";
  if (!await confirmed(t("removeTitle", { name }), used + t("removeHelp"), t("remove"))) return;
  await doing(async () => {
    await store.save();
    store.take(await server("remove", { name }));
    store.forgetChanges();
    await store.check();
    go(null);
  });
}
