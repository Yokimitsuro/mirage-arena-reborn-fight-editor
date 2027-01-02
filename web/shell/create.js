// What is new in the mod, by what is asked for it. Maps, walls and bosses have pages of their own.
import { fileNameOf } from "../core/files.js";
import { fighter, roomOf } from "../core/names.js";
import { server } from "../core/server.js";
import { store } from "../core/store.js";
import { askName, askWhich, doing } from "../ui/dialogs.js";
import { t } from "../words/words.js";
import { go } from "./navigation.js";

export async function newFight() {
  const name = await askName(t("newFight"), { text: t("newFightHelp"), placeholder: t("newFightExample") });
  if (!name) return;
  const stem = fileNameOf(name) || "fight", isTaken = file => file in store.mod.texts;
  let file = `${stem}.txt`;
  for (let i = 2; isTaken(file); i++) file = `${stem}_${i}.txt`;
  store.edit(file, `name: ${name.replace(/#/g, "")}\nmap: Arena\nstars: 2\nlevel: 14\nround: Flood x4\n`);
  go(file);
}

export async function newEffect() {
  const name = await askName(t("newEffect"), {
    text: t("newEffectHelp"), placeholder: "dark_flame", pattern: "[a-z][a-z0-9_]{0,23}", hint: t("effectNameHint"),
  });
  if (name) await make("effect", name, () => store.check());
}

export async function newScript() {
  const names = [...Object.keys(store.tables.storyBosses), ...Object.keys(store.mod.bosses)];
  const who = await askWhich(t("newScript"), t("newScriptHelp"), names);
  if (who) await make("script", who);
}

export async function newScene() {
  const { enemies, arenaBosses, storyBosses } = store.tables;
  const names = [store.mod.bosses, storyBosses, arenaBosses, store.mod.enemies, enemies].flatMap(Object.keys);
  const who = await askWhich(t("newScene"), t("newSceneHelp"), names.filter(name => !roomOf(fighter(name))));
  if (who) await make("scene", who);
}

// The server writes it, to start from, and one goes to it. before: what has to be done first.
function make(kind, name, before = () => {}) {
  return doing(async () => {
    const { file, contents } = await server("new", { kind, name });
    store.take(contents);
    await before();
    go(file);
  });
}
