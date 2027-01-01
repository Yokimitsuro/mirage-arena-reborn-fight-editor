// Whose script one is, by the fights that name it or else by its own name.
import { stemOf, usersOf } from "../../core/files.js";
import { fighter } from "../../core/names.js";
import { store } from "../../core/store.js";
import { Text } from "../../formats/text.js";

export function bossOf(name) {
  for (const fight of usersOf(name)) {
    const line = new Text(store.mod.texts[fight]).all().find(({ key, value }) => key.startsWith("script ") && value === name);
    if (line) return fighter(line.key.slice("script ".length));
  }
  return fighter(stemOf(name).replace(/_/g, " "));
}

// A whole script of its author's, without FightKit's words: nothing of them is said there.
const HIS_OWN_WAY = /plays_online\s*=\s*true/;
export const isHisOwnWay = text => HIS_OWN_WAY.test(text);
