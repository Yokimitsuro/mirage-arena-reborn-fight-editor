// The page: which mod is open, what of it is being changed, and what is wrong with it.
import { endingOf, filesOf } from "./core/files.js";
import { server, takeKey } from "./core/server.js";
import { store } from "./core/store.js";
import { aboutMod } from "./pages/about.js";
import { newBoss, newEnemy } from "./pages/boss/new.js";
import { ownBoss, ownEnemy } from "./pages/boss/own.js";
import { effectEditor } from "./pages/effect/index.js";
import { fightAdvice } from "./pages/fight/advice.js";
import { fightEditor } from "./pages/fight/index.js";
import { finishPage } from "./pages/finish.js";
import { newMap } from "./pages/map/new.js";
import { ownMap } from "./pages/map/own.js";
import { sceneEditor } from "./pages/scene/index.js";
import { scriptEditor } from "./pages/script/index.js";
import { scriptWrongs } from "./pages/script/wrongs.js";
import { textEditor } from "./pages/text.js";
import { wallsEditor } from "./pages/walls/index.js";
import { newWalls } from "./pages/walls/new.js";
import { drawList, drawState, fileHead, layout, step } from "./shell/frame.js";
import { home } from "./shell/home.js";
import { now, shownBy } from "./shell/navigation.js";
import { fill, h } from "./ui/elements.js";
import { setLanguage, t } from "./words/words.js";

// Each gives {element} and, if it needs them, heard(what, name): store.js has changed, and end(): it goes away.
const EDITORS = { ".txt": fightEditor, ".scene": sceneEditor, ".effect": effectEditor, ".walls": wallsEditor, ".lua": scriptEditor };
const PAGES = {
  about: aboutMod, finish: finishPage, "new walls": newWalls, "new boss": newBoss, "new enemy": newEnemy, "new map": newMap,
};
const OF_THE_MOD = { boss: ownBoss, enemy: ownEnemy, map: ownMap };
const ALSO_WRONG = { ".lua": scriptWrongs, ".txt": fightAdvice };

const page = document.getElementById("page");
let open = null;                           // The one that is shown.

// ---- what is shown

const isFile = name => name in store.mod.texts;
function ownOf(name) {                     // [its page, its name] of "boss Dark Eraqus", or null.
  const [, kind, whose] = /^(\w+) (.+)$/.exec(name) ?? [];
  return kind in OF_THE_MOD ? [OF_THE_MOD[kind], whose] : null;
}

function show() {
  open?.end?.();
  open = null;
  if (!store.mod) return home(page);
  if (!now.name || !isFile(now.name) && !ownOf(now.name) && !PAGES[now.name]) now.name = filesOf(".txt")[0] ?? "about";
  const main = document.getElementById("main") ?? layout(page);
  open = made(now.name, now.given);
  now.given = null;
  fill(main, isFile(now.name) ? fileHead(now.name) : null, open.element);
  drawList();
  return drawState();
}

function made(name, given) {
  const own = ownOf(name);
  try {
    if (isFile(name)) return (now.asText ? textEditor : EDITORS[endingOf(name)])(name, given);
    return own ? own[0](own[1]) : PAGES[name](given);
  } catch (wrong) {                        // The text has something that the forms cannot show: as it is.
    console.error(wrong);
    return isFile(name) ? textEditor(name) : { element: h("p.bad", wrong.message) };
  }
}

// ---- what changes

function changed(what, name) {
  if (!store.mod || !document.getElementById("main")) return;
  if (["wrong", "saving", "edit"].includes(what)) drawState();
  if (["wrong", "files"].includes(what)) drawList();
  const isGone = endingOf(now.name) in EDITORS && !isFile(now.name);           // And another page is on its way.
  if (!isGone) return open?.heard?.(what, name);
  open?.end?.();                           // Or it would go on drawing what there is no more.
  open = null;
}

function pressed(event) {
  if (!(event.ctrlKey || event.metaKey) || !store.mod) return;
  const key = event.key.toLowerCase();
  if (!["s", "y", "z"].includes(key)) return;
  event.preventDefault();
  if (key === "s") store.save();
  else step(key === "y" || event.shiftKey ? "redo" : "undo");
}

function leaving(event) {                  // The browser asks before it goes, if something is not saved yet.
  if (!store.mod || store.saved()) return;
  store.save();
  event.preventDefault();
}

// ---- starting

async function begin() {
  setLanguage(navigator.language);
  if (!takeKey()) return void fill(page, h("p.bad", t("openItAgain")));
  shownBy(show);
  store.alsoWrong = name => ALSO_WRONG[endingOf(name)]?.(name) ?? [];
  store.listen(changed);
  addEventListener("keydown", pressed);
  addEventListener("beforeunload", leaving);
  try {
    store.start = await server("start");
    store.tables = store.start.tables;
    if (store.start.language) setLanguage(store.start.language);
    show();
  } catch (wrong) {
    fill(page, h("p.bad", wrong.message));
  }
}
begin();
