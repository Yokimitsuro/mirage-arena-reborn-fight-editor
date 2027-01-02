// What could be better in a fight, though the game takes it as it is.
import { isBoss, isPresented } from "../../core/names.js";
import { store } from "../../core/store.js";
import { Text } from "../../formats/text.js";
import { t } from "../../words/words.js";
import { inRoom, lineAbout, startLast } from "./fighters.js";

// The boss that just stands there when the last round starts: he has no scene and none was written for him.
export function bossWithoutScene(text) {
  if (text.get("scene") === "no" || inRoom(text)) return null;
  const bosses = startLast(text).filter(isBoss), comesIn = who => isPresented(who) || lineAbout(text, "scene", who);
  return bosses.some(comesIn) ? null : bosses[0] ?? null;
}

// As store.js has them.
export function fightAdvice(name) {
  const boss = bossWithoutScene(new Text(store.mod.texts[name]));
  return boss ? [{ file: name, line: 0, still: true, said: true, text: t("bossWithoutScene", { boss: boss.name }) }] : [];
}
