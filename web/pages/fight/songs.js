// The songs of a fight: the one of its map, the one of a boss, or any by its number.
import { store } from "../../core/store.js";
import { plain } from "../../formats/text.js";
import { asOptions, field, h, numeric, select } from "../../ui/elements.js";
import { t } from "../../words/words.js";

export function songs(fight, text) {
  return [
    song(fight, text, "music", { label: t("music"), help: t("musicHelp"), usual: [["", t("musicOfMap")]] }),
    song(fight, text, "boss music", {
      label: t("bossMusic"), help: t("bossMusicHelp"), usual: [["", t("musicOfBoss")], ["map", t("musicMapToo")]],
    }),
  ];
}

function song(fight, text, key, { label, help, usual }) {
  const { songs: known, limits, arenaBosses, storyBosses } = store.tables, value = text.get(key);
  const whose = known.find(one => plain(one) === plain(value) || arenaBosses[one] === value || storyBosses[one] === value);
  const byNumber = Boolean(value) && value !== "map" && !whose;
  const options = { [t("usual")]: [...usual, ["number", t("musicNumber")]], [t("musicOf")]: asOptions(known) };
  const choose = fight.again(now => fight.set(key, now === "number" ? "1" : now));
  return field(label, h("div.with",
    select(whose ?? (byNumber ? "number" : value), options, choose),
    byNumber ? numeric(value, now => fight.set(key, String(now), key), { min: 1, max: limits.song, step: 1 }) : null), help);
}
